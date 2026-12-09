import { describe, it, expect } from 'vitest';
import { saveRun, loadRun, loadMeta, saveMeta, SAVE_VERSION } from '../src/run/save';
import { newRun, draftPick, startGame } from '../src/run/run';

const mem = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k), m } as any; };
describe('save', () => {
  it('round-trips a run, including a game in progress', () => {
    const s = mem(), r = newRun('balanced', 5); draftPick(r, 0); draftPick(r, 0); draftPick(r, 0); startGame(r);
    saveRun(r, s); expect(loadRun(s)).toEqual(JSON.parse(JSON.stringify(r)));
  });
  it('corrupt JSON gives null', () => { const s = mem(); s.setItem('dd-run', '{nope'); expect(loadRun(s)).toBeNull(); });
  it('old version gives null', () => { const s = mem(); s.setItem('dd-run', JSON.stringify({ version: SAVE_VERSION - 1 })); expect(loadRun(s)).toBeNull(); });
  it('throwing storage gives null and never throws', () => {
    const bad = { getItem() { throw new Error('denied'); }, setItem() { throw new Error('denied'); }, removeItem() {} } as any;
    expect(loadRun(bad)).toBeNull(); expect(() => saveRun(newRun('balanced', 1), bad)).not.toThrow();
  });
  it('null storage is fine', () => { expect(loadRun(null)).toBeNull(); expect(() => saveRun(newRun('balanced', 1), null)).not.toThrow(); });
  it('meta stores unlocked archetypes', () => { const s = mem(); saveMeta({ unlocked: ['bash'], titles: 1 }, s); expect(loadMeta(s).unlocked).toEqual(['bash']); expect(loadMeta(null).unlocked).toEqual([]); });
});
