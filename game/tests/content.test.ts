import { describe, it, expect } from 'vitest';
import { CARDS } from '../src/content/cards';
import { PLAYERS, FREE_AGENT_POOL } from '../src/content/players';
import { POWERUPS } from '../src/content/powerups';
import { START_TEAMS, OPPONENTS, makeOpponent } from '../src/content/teams';
import { FIELD_POS } from '../src/engine/types';
import { Rng } from '../src/engine/rng';

const checkTeam = (t: any, P: Record<string, any>) => {
  expect(t.lineup).toHaveLength(9);
  expect(new Set(t.lineup.map((id: string) => P[id].pos))).toEqual(new Set(FIELD_POS));
  expect(t.rotation).toHaveLength(2); t.rotation.forEach((id: string) => expect(P[id].pos).toBe('SP'));
  expect(t.bullpen).toHaveLength(3); t.bullpen.forEach((id: string) => expect(P[id].pos).toBe('RP'));
  expect(t.bench.length >= 1 && t.bench.length <= 2).toBe(true);
};
describe('content', () => {
  it('player cards exist', () => { for (const p of Object.values(PLAYERS)) for (const c of p.cards) expect(CARDS[c], `${p.id}:${c}`).toBeTruthy(); });
  it('has at least 40 players with unique names', () => {
    expect(Object.keys(PLAYERS).length).toBeGreaterThanOrEqual(40);
    const names = Object.values(PLAYERS).map(p => p.name); expect(new Set(names).size).toBe(names.length);
    expect(FREE_AGENT_POOL.length).toBeGreaterThanOrEqual(40);
  });
  it('pitch mixes sum to 1', () => { for (const p of Object.values(PLAYERS)) if (p.mix) expect(Object.values(p.mix).reduce((a, b) => a + b, 0)).toBeCloseTo(1, 6); });
  it('start teams are valid', () => { for (const t of Object.values(START_TEAMS)) { checkTeam(t, PLAYERS); [...t.lineup, ...t.bench, ...t.rotation, ...t.bullpen].forEach(id => expect(PLAYERS[id], id).toBeTruthy()); } });
  it('upgrades exist', () => { for (const c of Object.values(CARDS)) if (c.upgradeTo) expect(CARDS[c.upgradeTo]).toBeTruthy(); });
  it('has opponents and power-ups', () => { expect(OPPONENTS.length).toBeGreaterThanOrEqual(10); expect(Object.keys(POWERUPS).length).toBeGreaterThanOrEqual(15); });
  it('generated opponents are valid', () => {
    for (const o of OPPONENTS) { const { team, players } = makeOpponent(o, new Rng(7), 'opp'); checkTeam(team, players);
      for (const p of Object.values(players)) if (p.mix) expect(Object.values(p.mix).reduce((a, b) => a + b, 0)).toBeCloseTo(1, 6); }
  });
});
