import type { Outcome } from './types';

export type Bases = [string | null, string | null, string | null];
export interface Chance { chance(p: number): boolean }
export interface PlayResult { bases: Bases; outs: number; runs: string[]; rbi: number; note?: 'DP' | 'SF' | 'FC' | 'SAC' | 'BUNT_HIT' | 'POP' }

const clampP = (p: number) => Math.max(.02, Math.min(.98, p));

export function applyOutcome(bases: Bases, outs: number, batter: string, o: Outcome, speedOf: (id: string) => number, rng: Chance): PlayResult {
  const [r1, r2, r3] = bases;
  const runs: string[] = [];
  const res = (b: Bases, o2: number, rbi: number, note?: PlayResult['note']): PlayResult => ({ bases: b, outs: o2, runs, rbi, note });
  switch (o) {
    case 'K': return res([r1, r2, r3], outs + 1, 0);
    case 'BB': {
      if (r1 && r2 && r3) { runs.push(r3); return res([batter, r1, r2], outs, 1); }
      if (r1 && r2) return res([batter, r1, r2], outs, 0);
      if (r1) return res([batter, r1, r3], outs, 0);
      return res([batter, r2, r3], outs, 0);
    }
    case 'HR': { for (const r of [r3, r2, r1]) if (r) runs.push(r); runs.push(batter); return res([null, null, null], outs, runs.length); }
    case '3B': { for (const r of [r3, r2, r1]) if (r) runs.push(r); return res([null, null, batter], outs, runs.length); }
    case '2B': {
      if (r3) runs.push(r3); if (r2) runs.push(r2);
      let third: string | null = null;
      if (r1) { if (rng.chance(clampP(.4 + .06 * (speedOf(r1) - 5)))) runs.push(r1); else third = r1; }
      return res([null, batter, third], outs, runs.length);
    }
    case '1B': {
      if (r3) runs.push(r3);
      let third: string | null = null, second: string | null = null;
      if (r2) { if (rng.chance(clampP(.55 + .06 * (speedOf(r2) - 5)))) runs.push(r2); else third = r2; }
      if (r1) { if (!third && rng.chance(clampP(.25 + .05 * (speedOf(r1) - 5)))) third = r1; else second = r1; }
      return res([batter, second, third], outs, runs.length);
    }
    case 'FB': {
      const o2 = outs + 1;
      if (o2 >= 3) return res([r1, r2, r3], o2, 0);
      if (r3) { runs.push(r3); const adv2 = r2 && rng.chance(.4); return res([r1, adv2 ? null : r2, adv2 ? r2 : null], o2, 1, 'SF'); }
      return res([r1, r2, r3], o2, 0);
    }
    case 'GB': {
      if (r1 && outs < 2 && rng.chance(clampP(.6 - .05 * (speedOf(batter) - 5)))) {
        const o2 = outs + 2;
        if (o2 < 3 && r3) runs.push(r3);
        return res([null, o2 < 3 ? null : r2, o2 < 3 ? r2 : r3], o2, 0, 'DP');
      }
      const o2 = outs + 1;
      if (o2 >= 3) return res([r1, r2, r3], o2, 0);
      if (r1) { // force at second, everyone else moves up if forced
        let third = r3;
        if (r2) { if (r3) runs.push(r3); third = r2; }
        return res([batter, null, third], o2, runs.length, 'FC');
      }
      let third = r3;
      if (r3 && rng.chance(.5)) { runs.push(r3); third = null; }
      if (r2 && !third) { third = r2; return res([null, null, third], o2, runs.length); }
      return res([null, r2, third], o2, runs.length);
    }
  }
}

export function steal(bases: Bases, outs: number, runnerBase: 1 | 2, speed: number, catcherGlove: number, bonus: number, rng: Chance): { bases: Bases; outs: number; success: boolean } {
  const b: Bases = [...bases] as Bases;
  const from = runnerBase - 1, runner = b[from];
  if (!runner || b[from + 1]) return { bases: b, outs, success: false };
  const p = clampP(.55 + .07 * (speed - 5) - .04 * (catcherGlove - 5) - (runnerBase === 2 ? .1 : 0) + bonus);
  b[from] = null;
  if (rng.chance(p)) { b[from + 1] = runner; return { bases: b, outs, success: true }; }
  return { bases: b, outs: outs + 1, success: false };
}

export const buntHitChance = (speed: number, bonus: number) => clampP(.08 + .04 * (speed - 5) + bonus);
export const BUNT_POP = .1;

export function bunt(bases: Bases, outs: number, batter: string, speed: number, hitBonus: number, rng: Chance): PlayResult {
  const [r1, r2, r3] = bases;
  const runs: string[] = [];
  if (rng.chance(buntHitChance(speed, hitBonus))) {
    if (r3) runs.push(r3);
    return { bases: [batter, r1, r2], outs, runs, rbi: runs.length, note: 'BUNT_HIT' };
  }
  if (rng.chance(BUNT_POP)) return { bases: [r1, r2, r3], outs: outs + 1, runs, rbi: 0, note: 'POP' };
  const o2 = outs + 1;
  if (o2 >= 3) return { bases: [r1, r2, r3], outs: o2, runs, rbi: 0, note: 'SAC' };
  if (r3) runs.push(r3);
  return { bases: [null, r1, r2], outs: o2, runs, rbi: runs.length, note: 'SAC' };
}
