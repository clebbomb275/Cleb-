import { describe, it, expect } from 'vitest';
import { loadRun, claimTitle } from '../src/run/save';
import { newRun } from '../src/run/run';
import { autoPlayAllowed } from '../src/engine/game';
import { testGame } from './helpers';

const mem = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) } as any; };

describe('final review fixes', () => {
  it('claimTitle records a championship once, at the moment the run is won', () => {
    const s = mem(), r = newRun('balanced', 3), meta = { unlocked: [] as string[], titles: 0 };
    expect(claimTitle(meta, r, s)).toBe(false); expect(meta.titles).toBe(0);
    r.phase = 'champion';
    expect(claimTitle(meta, r, s)).toBe(true); expect(claimTitle(meta, r, s)).toBe(false);
    expect(meta.titles).toBe(1); expect(meta.unlocked.length).toBeGreaterThan(0);
    expect(JSON.parse(s.getItem('dd-meta')).titles).toBe(1);
  });
  it('auto-play never fires under an open sheet or a chosen hand card', () => {
    const g = testGame(11, 'home'); g.bases = [null, null, null]; g.inning = 2; g.outs = 1;
    expect(autoPlayAllowed(g, { auto: true, busy: false, sheetOpen: false, sel: '' })).toBe(true);
    expect(autoPlayAllowed(g, { auto: true, busy: false, sheetOpen: true, sel: '' })).toBe(false);
    expect(autoPlayAllowed(g, { auto: true, busy: false, sheetOpen: false, sel: 'curve' })).toBe(false);
    expect(autoPlayAllowed(g, { auto: true, busy: false, sheetOpen: false, sel: 'fastball' })).toBe(true);
    expect(autoPlayAllowed(g, { auto: false, busy: false, sheetOpen: false, sel: '' })).toBe(false);
  });
  it('loadRun rejects a save whose phase is missing its state', () => {
    const s = mem(), r: any = newRun('balanced', 4);
    r.draft = null; s.setItem('dd-run', JSON.stringify(r)); expect(loadRun(s)).toBeNull();
    r.phase = 'game'; r.game = null; s.setItem('dd-run', JSON.stringify(r)); expect(loadRun(s)).toBeNull();
    r.phase = 'pregame'; s.setItem('dd-run', JSON.stringify(r)); expect(loadRun(s)).not.toBeNull();
  });
});
