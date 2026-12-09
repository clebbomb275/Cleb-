import { describe, it, expect } from 'vitest';
import { Rng } from '../src/engine/rng';
describe('Rng', () => {
  it('is deterministic per seed', () => {
    const a = new Rng(42), b = new Rng(42);
    const sa = Array.from({ length: 100 }, () => a.next()), sb = Array.from({ length: 100 }, () => b.next());
    expect(sa).toEqual(sb);
    expect(sa.every(x => x >= 0 && x < 1)).toBe(true);
  });
  it('differs across seeds', () => { expect(new Rng(1).next()).not.toEqual(new Rng(2).next()); });
  it('int stays in range', () => { const r = new Rng(3); for (let i = 0; i < 1000; i++) { const v = r.int(6); expect(v >= 0 && v <= 5 && Number.isInteger(v)).toBe(true); } });
  it('weighted skips zero weights', () => { const r = new Rng(4); for (let i = 0; i < 200; i++) expect(r.weighted({ a: 0, b: 1 })).toBe('b'); });
  it('resumes from state', () => { const r = new Rng(9); r.next(); const c = Rng.from(r.state()); expect(c.next()).toEqual(r.next()); });
  it('shuffle returns a permutation copy', () => { const a = [1,2,3,4,5]; const s = new Rng(5).shuffle(a); expect([...s].sort()).toEqual(a); expect(a).toEqual([1,2,3,4,5]); });
});
