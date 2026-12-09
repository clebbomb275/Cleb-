import { describe, it, expect } from 'vitest';
import { testGame } from './helpers';
import { INNINGS, playCard, previewOdds, pitchingChange, pinchHit, userBatting, side, isLowStakes } from '../src/engine/game';
import { card } from '../src/content/cards';

const basic = (g: any) => (userBatting(g) ? 'swing' : 'fastball');
const finish = (g: any) => { let n = 0; while (!g.over && n++ < 3000) playCard(g, basic(g)); return g; };

describe('game flow', () => {
  it('a game always finishes after at least INNINGS innings', () => {
    for (let s = 1; s <= 30; s++) { const g = finish(testGame(s)); expect(g.over).toBe(true); expect(g.inning).toBeGreaterThanOrEqual(INNINGS); expect(g.winner).toBeTruthy(); expect(g.score.home).not.toBe(g.score.away); }
  });
  it('extra innings happen on a tie and end with a winner', () => {
    let found = 0;
    for (let s = 1; s <= 300 && found < 3; s++) { const g = finish(testGame(s)); if (g.inning > INNINGS) { found++; expect(g.score.home).not.toBe(g.score.away); } }
    expect(found).toBeGreaterThan(0);
  });
  it('home team never bats in the last inning while already ahead, and walk-offs end the game', () => {
    for (let s = 1; s <= 60; s++) {
      const g = finish(testGame(s));
      for (const e of g.log) if (e.half === 'bottom' && e.inning >= INNINGS) expect(e.before.home).toBeLessThanOrEqual(e.before.away);
      const last = g.log[g.log.length - 1];
      if (g.winner === 'home' && last.half === 'bottom') expect(last.before.home).toBeLessThanOrEqual(last.before.away);
    }
  });
  it('hand refills to 4 side-appropriate cards each user half; basic moves always work', () => {
    const g = testGame(5);
    let halves = 0, lastKey = '';
    while (!g.over && halves < 6) {
      const key = g.inning + g.half;
      if (key !== lastKey && g.outs === 0 && g.bases.every(b => !b)) {
        lastKey = key; halves++;
        const want = userBatting(g) ? 'off' : 'def';
        expect(g.hand.length).toBeLessThanOrEqual(4);
        g.hand.forEach(id => expect(card(id).side).toBe(want));
        g.hand = [];
      }
      playCard(g, basic(g));
    }
  });
  it('preview odds sum to 1 for every card in hand', () => {
    const g = testGame(8);
    for (let i = 0; i < 40 && !g.over; i++) {
      for (const id of [basic(g), ...g.hand]) { const c = card(id); if (c.tactic === 'steal') continue; const o = previewOdds(g, id); expect(Object.values(o).reduce((a, b) => a + b, 0)).toBeCloseTo(1, 6); }
      playCard(g, basic(g));
    }
  });
  it('pitching change and pinch hit', () => {
    const g = testGame(3, 'away'); // user pitches in bottom
    while (userBatting(g)) playCard(g, 'swing');
    const me = side(g, 'user'), rel = me.bullpen[0];
    pitchingChange(g, rel);
    expect(me.pitcher).toBe(rel); expect(me.bullpen).not.toContain(rel); expect(me.fatigue[rel]).toBe(0);
    while (!userBatting(g) && !g.over) playCard(g, 'fastball');
    const benchId = me.bench[0], old = me.lineup[me.order % 9];
    expect(pinchHit(g, benchId)).toBe(true);
    expect(me.lineup[me.order % 9]).toBe(benchId); expect(me.removed).toContain(old);
    expect(pinchHit(g, old)).toBe(false);
  });
  it('with an exhausted bullpen the pitcher keeps going', () => {
    const g = testGame(4, 'away');
    while (userBatting(g)) playCard(g, 'swing');
    const me = side(g, 'user');
    for (const r of [...me.bullpen]) pitchingChange(g, r);
    expect(me.bullpen).toHaveLength(0);
    me.fatigue[me.pitcher] = 1.4;
    expect(() => finish(g)).not.toThrow();
    expect(g.over).toBe(true);
  });
  it('low-stakes detection', () => { const g = testGame(2); g.inning = 3; g.bases = [null, null, null]; g.score = { home: 5, away: 0 }; expect(isLowStakes(g)).toBe(true); g.inning = 8; expect(isLowStakes(g)).toBe(false); });
});
