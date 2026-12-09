import { describe, it, expect } from 'vitest';
import { testGame } from './helpers';
import { autoPlay, INNINGS } from '../src/engine/game';
import { newRun, draftPick, gameLineup, rosterIds, def } from '../src/run/run';
import { cut } from '../src/run/frontoffice';
import { PLAYERS } from '../src/content/players';
import type { Pos } from '../src/engine/types';

const finish = (g: any) => { let k = 0; while (!g.over && k++ < 3000) autoPlay(g); return g; };
const drafted = (seed = 5) => { const r = newRun('balanced', seed); draftPick(r, 0); draftPick(r, 0); draftPick(r, 0); return r; };
const posOf = (r: any, id: string): Pos => r.players[id]?.pos ?? def(id).pos;

describe('five-inning games', () => {
  it('games are five innings', () => { expect(INNINGS).toBe(5); });
  it('a game ends after 5 innings unless tied, and extra innings keep going until someone leads', () => {
    let sawExtra = false, sawFive = false;
    for (let s = 1; s <= 60; s++) {
      const g = finish(testGame(s));
      expect(g.over).toBe(true); expect(g.score.home).not.toBe(g.score.away);
      expect(g.inning).toBeGreaterThanOrEqual(INNINGS);
      if (g.inning === INNINGS) sawFive = true; else sawExtra = true;
      if (g.inning > INNINGS) expect(g.log.some((e: any) => e.inning === INNINGS + 1)).toBe(true);
    }
    expect(sawFive).toBe(true); expect(sawExtra).toBe(true);
  });
  it('the home team does not bat in the bottom of the 5th when already ahead', () => {
    for (let s = 1; s <= 40; s++) {
      const g = finish(testGame(s));
      for (const e of g.log) if (e.half === 'bottom' && e.inning >= INNINGS) expect(e.before.home).toBeLessThanOrEqual(e.before.away);
    }
  });
});

describe('cuts need someone who can play the position', () => {
  it('a starter cannot be cut when nobody else plays his position', () => {
    const r = drafted(); const c = r.roster.lineup.find(id => posOf(r, id) === 'C')!;
    r.roster.bench = r.roster.bench.filter(b => def(b).pos !== 'C');
    const res = cut(r, c); expect(res.ok).toBe(false); expect(res.reason).toMatch(/C|catcher/i);
    expect(rosterIds(r)).toContain(c);
  });
  it('a starter can be cut when a bench player plays his position, and that player takes the spot at that position', () => {
    const r = drafted(); const c = r.roster.lineup.find(id => posOf(r, id) === 'C')!;
    const backup = Object.keys(PLAYERS).find(id => PLAYERS[id].pos === 'C' && !rosterIds(r).includes(id))!;
    r.roster.bench = [backup]; r.players[backup] = { id: backup, xp: 0, level: 1, hot: 0, injured: 0, levelUps: 0, cardUpgrades: {}, statBoost: {} };
    expect(cut(r, c).ok).toBe(true);
    expect(r.roster.lineup).toContain(backup); expect(posOf(r, backup)).toBe('C');
    expect(r.roster.lineup.filter(id => posOf(r, id) === 'C')).toHaveLength(1);
  });
  it('a bench player can be cut while a starter covers his position', () => {
    const r = drafted(); const b = r.roster.bench.find(id => def(id).bats)!;
    if (!r.roster.lineup.some(id => posOf(r, id) === def(b).pos) && def(b).pos !== 'DH') r.roster.lineup[0] = r.roster.lineup[0];
    expect(cut(r, b).ok).toBe(true);
  });
});

describe('injuries always have a fill-in', () => {
  it('an injured starter with no healthy bench is replaced by a call-up at his position', () => {
    const r = drafted(); const hurt = r.roster.lineup[3];
    for (const b of r.roster.bench) r.players[b].injured = 3;
    r.players[hurt].injured = 2;
    const L = gameLineup(r);
    expect(L.lineup).toHaveLength(9); expect(L.lineup).not.toContain(hurt); expect(new Set(L.lineup).size).toBe(9);
    const sub = L.lineup[3]; expect(L.players[sub]).toBeTruthy(); expect(L.players[sub].callup).toBe(true);
    expect(L.players[sub].pos).toBe(posOf(r, hurt) === 'DH' ? L.players[sub].pos : posOf(r, hurt));
    expect(rosterIds(r)).toContain(hurt); expect(rosterIds(r)).not.toContain(sub);
  });
  it('every lineup spot is filled even when the whole lineup and bench are hurt', () => {
    const r = drafted(); for (const id of [...r.roster.lineup, ...r.roster.bench]) r.players[id].injured = 2;
    const L = gameLineup(r); expect(new Set(L.lineup).size).toBe(9);
    for (const id of L.lineup) expect(r.players[id]?.injured ?? 0).toBe(0);
  });
  it('a call-up starts on the mound when every starter is hurt', () => {
    const r = drafted(); for (const id of [...r.roster.rotation, ...r.roster.bullpen]) r.players[id].injured = 2;
    const L = gameLineup(r); expect(L.players[L.pitcher].callup).toBe(true); expect(L.players[L.pitcher].pitches).toBeTruthy();
  });
});

describe('small fixes', () => {
  it('the bonus pick never repeats a free agent or the trade target', async () => {
    const { openOffice } = await import('../src/run/frontoffice');
    for (let s = 1; s <= 40; s++) {
      const r = drafted(s); r.extraPicks = 1; r.phase = 'office'; const o = openOffice(r);
      for (const id of o.pick ?? []) { expect(o.freeAgents).not.toContain(id); expect(o.trade?.get).not.toBe(id); }
    }
  });
  it('a pinch hitter works against a pitcher with no listed pitch mix', async () => {
    const { pinchHit, side, userBatting } = await import('../src/engine/game');
    for (let s = 1; s <= 20; s++) {
      const g = testGame(s, 'away'); if (!userBatting(g)) continue;
      const opp = side(g, 'opp'); delete (g.players[opp.pitcher] as any).mix;
      const b = side(g, 'user').bench[0]; if (!b) continue;
      expect(() => pinchHit(g, b)).not.toThrow(); return;
    }
  });
  it('reloading right after a game shows the results again', async () => {
    const { resumeScreen, startGame, finishGame } = await import('../src/run/run');
    const r = drafted(); startGame(r); finish(r.game); finishGame(r);
    if (r.phase === 'office') { expect(resumeScreen(r)).toBe('results'); r.office = {}; expect(resumeScreen(r)).toBe('office'); }
  });
});
