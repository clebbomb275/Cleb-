import { describe, it, expect } from 'vitest';
import { newRun, draftPick, buildDeck, rosterIds } from '../src/run/run';
import { openOffice, sign, payroll, buyCoaching, buyPowerUp, cut, resolveLevelUp, acceptTrade } from '../src/run/frontoffice';
import { PLAYERS } from '../src/content/players';

const ready = () => { const r = newRun('balanced', 11); draftPick(r, 0); draftPick(r, 0); draftPick(r, 0); r.phase = 'office'; return r; };
describe('front office', () => {
  it('refuses a signing over the cap and leaves the roster unchanged', () => {
    const r = ready(); const o = openOffice(r); r.cap = payroll(r) + 1;
    const id = Object.keys(PLAYERS).find(k => PLAYERS[k].salary > 10 && !rosterIds(r).includes(k) && PLAYERS[k].bats)!;
    o.freeAgents = [id]; const before = JSON.stringify(r.roster);
    expect(sign(r, o, id, r.roster.lineup[0])).toEqual({ ok: false, reason: 'Over the payroll cap' });
    expect(JSON.stringify(r.roster)).toBe(before);
  });
  it('full roster needs a release choice', () => {
    const r = ready(); r.cap = 999; const o = openOffice(r);
    for (const h of Object.keys(PLAYERS).filter(k => PLAYERS[k].bats && !PLAYERS[k].callup && !rosterIds(r).includes(k)).slice(0, 4)) if (r.roster.bench.length < 4) r.roster.bench.push(h);
    const id = Object.keys(PLAYERS).find(k => PLAYERS[k].bats && !rosterIds(r).includes(k))!; o.freeAgents = [id];
    expect(sign(r, o, id).ok).toBe(false);
  });
  it('signing with a release removes the old player and his cards', () => {
    const r = ready(); r.cap = 999; const o = openOffice(r);
    const old = 'hank_hefty'; const pw = buildDeck(r).filter(c => c === 'power').length;
    const id = 'eli_eagleeye'; o.freeAgents = [id];
    expect(sign(r, o, id, old).ok).toBe(true);
    expect(rosterIds(r)).not.toContain(old); expect(rosterIds(r)).toContain(id);
    expect(buildDeck(r).filter(c => c === 'power').length).toBe(pw - 1);
  });
  it('coaching: cannot remove basic cards; teach adds a card', () => {
    const r = ready(); r.cash = 99;
    expect(buyCoaching(r, { kind: 'remove-card', cost: 4 }, 'swing').ok).toBe(false);
    const c = buildDeck(r)[0];
    expect(buyCoaching(r, { kind: 'remove-card', cost: 4 }, c).ok).toBe(true); expect(r.deckRemoved).toContain(c);
    expect(buyCoaching(r, { kind: 'teach-card', cost: 6, cardId: 'gap_shot' }).ok).toBe(true); expect(r.deckExtra).toContain('gap_shot');
  });
  it('power-ups cost cash', () => {
    const r = ready(); const o = openOffice(r); r.cash = 0;
    expect(buyPowerUp(r, o, o.powerups[0]).ok).toBe(false); r.cash = 50; expect(buyPowerUp(r, o, o.powerups[0]).ok).toBe(true);
  });
  it('cannot cut below a full lineup', () => {
    const r = ready(); r.roster.bench = []; expect(cut(r, r.roster.lineup[0]).ok).toBe(false);
  });
  it('level-up: stat or card upgrade', () => {
    const r = ready(); const id = 'hank_hefty'; r.players[id].levelUps = 2;
    expect(resolveLevelUp(r, id, { type: 'stat', stat: 'power' }).ok).toBe(true); expect(r.players[id].statBoost.power).toBe(1);
    expect(resolveLevelUp(r, id, { type: 'card', cardId: 'power' }).ok).toBe(true); expect(buildDeck(r)).toContain('power_plus');
    expect(resolveLevelUp(r, id, { type: 'stat', stat: 'power' }).ok).toBe(false);
  });
  it('trade offers swap players when accepted', () => {
    const r = ready(); r.cap = 999; r.cash = 99; const o = openOffice(r);
    if (o.trade) { const t = o.trade; expect(acceptTrade(r, o).ok).toBe(true); expect(rosterIds(r)).toContain(t.get); expect(rosterIds(r)).not.toContain(t.give); }
  });
});
