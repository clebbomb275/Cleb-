import { describe, it, expect } from 'vitest';
import { newRun, draftPick, recordResult, canSkip, skipGame, buildDeck, startGame, gameLineup, releasePlayer, rosterIds, finishGame } from '../src/run/run';
import { PLAYERS } from '../src/content/players';
import { playCard, userBatting } from '../src/engine/game';

const drafted = (seed = 1) => { const r = newRun('balanced', seed); draftPick(r, 0); draftPick(r, 0); draftPick(r, 0); return r; };
describe('run', () => {
  it('starts with a 3-round draft (2 players, 1 power-up) that varies by seed', () => {
    const a = newRun('balanced', 1), b = newRun('balanced', 2);
    expect(a.phase).toBe('draft'); expect(a.draft!.kinds).toEqual(['player', 'player', 'powerup']);
    expect(a.draft!.offers[0]).toHaveLength(3); expect(a.draft!.offers[0]).not.toEqual(b.draft!.offers[0]);
  });
  it('finishing the draft goes to pregame with picks applied', () => {
    const r = drafted(); expect(r.phase).toBe('pregame'); expect(r.powerups).toHaveLength(1);
    expect(Object.keys(r.players).length).toBeGreaterThan(15);
  });
  it('skip only after clinching', () => {
    const r = drafted(); recordResult(r, true); recordResult(r, true); expect(canSkip(r)).toBe(false);
    recordResult(r, true); expect(canSkip(r)).toBe(true); skipGame(r, 'cap'); expect(r.season.played).toBe(4);
  });
  it('2 wins in 5 ends the run', () => { const r = drafted(); [true, true, false, false, false].forEach(w => recordResult(r, w)); expect(r.phase).toBe('over'); });
  it('3 wins makes playoffs, a lost division series ends it', () => {
    const r = drafted(); [true, true, true, false, false].forEach(w => recordResult(r, w));
    expect(r.playoffs.round).toBe(1); [true, false, false].forEach(w => recordResult(r, w)); expect(r.phase).toBe('over');
  });
  it('winning three series makes you champion and unlocks archetypes', () => {
    const r = drafted(); [true, true, true, true, true].forEach(w => recordResult(r, w));
    [true, true, true, true, true, true, true].forEach(w => recordResult(r, w));
    expect(r.phase).toBe('champion'); expect(r.unlockedNow?.length).toBeGreaterThan(0);
  });
  it('injured lineup player with no healthy bench still yields a valid lineup', () => {
    const r = drafted(); const ids = r.roster.lineup;
    for (const b of r.roster.bench) r.players[b].injured = 3;
    r.players[ids[0]].injured = 2;
    const L = gameLineup(r); expect(L.lineup).toHaveLength(9); expect(new Set(L.lineup).size).toBe(9);
    expect(L.players[ids[0]].bats!.contact).toBeLessThan(PLAYERS[ids[0]].bats!.contact + 1);
  });
  it('injured lineup player is swapped for a healthy bench player', () => {
    const r = drafted(); const hurt = r.roster.lineup[2], sub = r.roster.bench.find(b => PLAYERS[b].bats)!;
    r.players[hurt].injured = 2; for (const b of r.roster.bench) if (b !== sub) r.players[b].injured = 2;
    const L = gameLineup(r); expect(L.lineup).toContain(sub); expect(L.lineup).not.toContain(hurt);
  });
  it('cut player cards leave the deck', () => {
    const r = drafted(); const id = 'hank_hefty'; const before = buildDeck(r).filter(c => c === 'power').length;
    releasePlayer(r, id); expect(rosterIds(r)).not.toContain(id); expect(buildDeck(r).filter(c => c === 'power').length).toBe(before - 1);
  });
  it('a real game can be started and finished', () => {
    const r = drafted(); startGame(r); const g = r.game!; let n = 0;
    while (!g.over && n++ < 3000) playCard(g, userBatting(g) ? 'swing' : 'fastball');
    const sum = finishGame(r); expect(['office', 'over']).toContain(r.phase); expect(sum.cash).toBeGreaterThan(0); expect(r.season.played).toBe(1);
  });
});
