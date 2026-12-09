import { describe, it, expect } from 'vitest';
import { testGame } from './helpers';
import { keyMoment, autoPlay, battingKey, currentMatchup, INNINGS } from '../src/engine/game';
import { newRun, draftPick, rosterIds, finishGame, startGame, def, BENCH_MAX, PEN_MAX } from '../src/run/run';
import { openOffice, sign, payroll, salaryOf } from '../src/run/frontoffice';
import { PLAYERS, FREE_AGENT_POOL } from '../src/content/players';

const drafted = (seed = 5) => { const r = newRun('balanced', seed); draftPick(r, 0); draftPick(r, 0); draftPick(r, 0); r.phase = 'office'; return r; };
const finish = (g: any) => { let k = 0; while (!g.over && k++ < 3000) autoPlay(g); return g; };

describe('room to add players', () => {
  it('starts with a $130M cap', () => { expect(newRun('balanced', 1).cap).toBe(130); });
  it('after the draft there is an open bench spot and an open bullpen spot', () => {
    expect(BENCH_MAX).toBe(4); expect(PEN_MAX).toBe(4);
    for (let s = 1; s <= 20; s++) {
      const r = drafted(s); const o = openOffice(r); r.cap = 999;
      const hitter = FREE_AGENT_POOL.find(id => PLAYERS[id].bats && !rosterIds(r).includes(id))!;
      const arm = FREE_AGENT_POOL.find(id => PLAYERS[id].pos === 'RP' && !rosterIds(r).includes(id))!;
      o.freeAgents.push(hitter, arm); const n = rosterIds(r).length;
      if (r.roster.bench.length < BENCH_MAX) { expect(sign(r, o, hitter).ok).toBe(true); }
      if (r.roster.bullpen.length < PEN_MAX) { expect(sign(r, o, arm).ok).toBe(true); expect(r.roster.bullpen).toContain(arm); }
      expect(rosterIds(r).length).toBeGreaterThan(n);
    }
  });
  it('a typical drafted roster can afford two mid-priced free agents without a cut', () => {
    let ok = 0;
    for (let s = 1; s <= 30; s++) { const r = drafted(s); if (payroll(r) + 28 <= r.cap) ok++; }
    expect(ok).toBeGreaterThanOrEqual(27);
  });
  it('level-ups come with a $1M raise that counts against the cap', () => {
    const r = drafted(); startGame(r); finish(r.game); const before = payroll(r);
    const s = finishGame(r); const ups = s.levelUps.length;
    expect(payroll(r)).toBe(before + ups);
    for (const id of new Set(s.levelUps)) expect(salaryOf(r, id)).toBeGreaterThan(def(id).salary);
  });
});

describe('key moments', () => {
  it('runner in scoring position is a key moment', () => {
    const g = testGame(3); g.inning = 2; g.bases = [null, 'x', null]; expect(keyMoment(g)).toMatch(/scoring position/i);
  });
  it('the final inning is a key moment', () => {
    const g = testGame(3); g.inning = INNINGS; g.bases = [null, null, null]; expect(keyMoment(g)).toMatch(/final inning/i);
    g.inning = INNINGS + 1; expect(keyMoment(g)).toMatch(/extra/i);
  });
  it("the batting team's best hitter coming up is a key moment", () => {
    const g = testGame(3); g.inning = 2; g.bases = [null, null, null];
    const bs = g[battingKey(g)], q = (id: string) => { const b = g.players[id].bats!; return b.contact + b.power + b.eye; };
    const best = bs.lineup.reduce((a, b) => (q(b) > q(a) ? b : a));
    bs.order = bs.lineup.indexOf(best); expect(currentMatchup(g).batter).toBe(best);
    expect(keyMoment(g)).toMatch(/best hitter/i);
    bs.order = (bs.order + 1) % 9; if (q(currentMatchup(g).batter) < q(best)) expect(keyMoment(g)).toBeNull();
  });
  it('a typical game asks for about 10–25 decisions', () => {
    let total = 0;
    for (let s = 1; s <= 40; s++) { const g = testGame(s); let k = 0; while (!g.over && k++ < 3000) { if (keyMoment(g)) total++; autoPlay(g); } }
    const avg = total / 40; expect(avg).toBeGreaterThan(10); expect(avg).toBeLessThan(25);
  });
});

describe('saved runs from before v1.2', () => {
  it('get the extra $30M of cap room once, new runs do not', async () => {
    const { loadRun, saveRun } = await import('../src/run/save');
    const m = new Map<string, string>(), s = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) } as any;
    const old: any = newRun('balanced', 2); old.cap = 105; delete old.capV12; m.set('dd-run', JSON.stringify(old));
    const a = loadRun(s)!; expect(a.cap).toBe(135); saveRun(a, s); expect(loadRun(s)!.cap).toBe(135);
    const fresh = newRun('balanced', 3); saveRun(fresh, s); expect(loadRun(s)!.cap).toBe(130);
  });
});
