import { describe, it, expect } from 'vitest';
import { applyOutcome, steal, bunt, type Bases } from '../src/engine/bases';
const yes = { chance: () => true }, no = { chance: () => false };
const sp = () => 5;
const E: Bases = [null, null, null];
describe('applyOutcome', () => {
  it('grand slam', () => { const r = applyOutcome(['a', 'b', 'c'], 0, 'z', 'HR', sp, no); expect(r.runs).toEqual(['c', 'b', 'a', 'z']); expect(r.rbi).toBe(4); expect(r.bases).toEqual(E); });
  it('walk with runner on 1st', () => { const r = applyOutcome(['a', null, null], 0, 'z', 'BB', sp, no); expect(r.bases).toEqual(['z', 'a', null]); expect(r.runs).toEqual([]); });
  it('walk bases loaded forces a run', () => { const r = applyOutcome(['a', 'b', 'c'], 0, 'z', 'BB', sp, no); expect(r.runs).toEqual(['c']); expect(r.rbi).toBe(1); expect(r.bases).toEqual(['z', 'a', 'b']); });
  it('sac fly with 1 out', () => { const r = applyOutcome([null, null, 'c'], 1, 'z', 'FB', sp, no); expect(r.runs).toEqual(['c']); expect(r.note).toBe('SF'); expect(r.outs).toBe(2); });
  it('no sac fly with 2 outs', () => { const r = applyOutcome([null, null, 'c'], 2, 'z', 'FB', sp, no); expect(r.runs).toEqual([]); expect(r.outs).toBe(3); });
  it('double play', () => { const r = applyOutcome(['a', null, null], 0, 'z', 'GB', sp, yes); expect(r.outs).toBe(2); expect(r.bases).toEqual(E); expect(r.note).toBe('DP'); });
  it('fielders choice when no DP', () => { const r = applyOutcome(['a', null, null], 0, 'z', 'GB', sp, no); expect(r.outs).toBe(1); expect(r.bases).toEqual(['z', null, null]); });
  it('triple clears the bases', () => { const r = applyOutcome(['a', 'b', 'c'], 1, 'z', '3B', sp, no); expect(r.runs.length).toBe(3); expect(r.bases).toEqual([null, null, 'z']); });
  it('strikeout never moves runners', () => { const r = applyOutcome(['a', 'b', 'c'], 0, 'z', 'K', sp, yes); expect(r.bases).toEqual(['a', 'b', 'c']); expect(r.outs).toBe(1); expect(r.runs).toEqual([]); });
  it('single scores runner from 2nd when fast', () => { const r = applyOutcome([null, 'b', null], 0, 'z', '1B', sp, yes); expect(r.runs).toEqual(['b']); expect(r.bases[0]).toBe('z'); });
  it('steal success and failure', () => {
    expect(steal(['a', null, null], 0, 1, 5, 5, 0, yes)).toMatchObject({ success: true, bases: [null, 'a', null], outs: 0 });
    expect(steal(['a', null, null], 0, 1, 5, 5, 0, no)).toMatchObject({ success: false, bases: E, outs: 1 });
  });
  it('sacrifice bunt moves runners and costs an out', () => { const r = bunt(['a', null, null], 0, 'z', 5, 0, { chance: (p: number) => p > .5 }); expect(r.outs).toBe(1); expect(r.bases).toEqual([null, 'a', null]); });
});
