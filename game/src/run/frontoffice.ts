import { Rng } from '../engine/rng';
import { CARDS } from '../content/cards';
import { POWERUPS } from '../content/powerups';
import { PLAYERS } from '../content/players';
import { addPlayer, releasePlayer, coverFor, rosterIds, buildDeck, offerFreeAgents, teamMods, def, BENCH_MAX, PEN_MAX, type RunState } from './run';
import type { HitterStats, PitcherStats } from '../engine/types';

export interface CoachOffer { kind: 'remove-card' | 'teach-card' | 'scouting'; cost: number; cardId?: string }
export interface TradeOffer { give: string; get: string; cash: number /* + you receive, - you pay */ }
export interface Office { freeAgents: string[]; powerups: string[]; coaching: CoachOffer[]; trade: TradeOffer | null; pick: string[] | null; rerolls: number }
type Res = { ok: boolean; reason?: string };
const OK: Res = { ok: true };
const no = (reason: string): Res => ({ ok: false, reason });

/** Current salary: base contract plus raises earned by leveling up. */
export const salaryOf = (r: RunState, id: string) => def(id).salary + (r.players[id]?.raise ?? 0);
export const payroll = (r: RunState, ids = rosterIds(r)) => ids.reduce((a, id) => a + salaryOf(r, id), 0);
const TEACHABLE = Object.values(CARDS).filter(c => !c.basic && !c.id.endsWith('_plus')).map(c => c.id);

export function openOffice(r: RunState): Office {
  const g = Rng.from(r.rng);
  const nFa = 3 + (teamMods(r).faSlots ?? 0);
  const owned = new Set(r.powerups);
  const powerups = g.shuffle(Object.keys(POWERUPS).filter(p => !owned.has(p))).slice(0, 2);
  const coaching: CoachOffer[] = [{ kind: 'remove-card', cost: 4 }, { kind: 'teach-card', cost: 6, cardId: g.pick(TEACHABLE) }, { kind: 'scouting', cost: 5 }];
  r.rng = g.state();
  const freeAgents = offerFreeAgents(r, nFa);
  let trade: TradeOffer | null = null;
  const g2 = Rng.from(r.rng);
  if (g2.chance(.6)) {
    const give = g2.pick(rosterIds(r));
    const kind = def(give).bats ? 'h' : 'p';
    const cands = Object.keys(PLAYERS).filter(k => !rosterIds(r).includes(k) && !freeAgents.includes(k) && !PLAYERS[k].callup && (kind === 'h' ? !!PLAYERS[k].bats : !!PLAYERS[k].pitches) && PLAYERS[k].salary > def(give).salary);
    if (cands.length) { const get = g2.pick(cands); trade = { give, get, cash: -Math.max(1, Math.round((PLAYERS[get].salary - def(give).salary) / 3)) }; }
  }
  const pick = r.extraPicks > 0 ? offerFreeAgents(r, 3, [...freeAgents, ...(trade ? [trade.get] : [])]) : null;
  r.rng = g2.state();
  return (r.office = { freeAgents, powerups, coaching, trade, pick, rerolls: 0 });
}

function rosterRoom(r: RunState, id: string, cutId?: string): Res {
  const pitcher = !!def(id).pitches;
  if (cutId) {
    if (!rosterIds(r).includes(cutId)) return no('That player is not on your roster');
    if (!!def(cutId).pitches !== pitcher) return no(pitcher ? 'Release a pitcher to make room' : 'Release a hitter to make room');
    return OK;
  }
  if (!pitcher && r.roster.bench.length < BENCH_MAX) return OK;
  if (pitcher && r.roster.bullpen.length < PEN_MAX) return OK;
  return no('Roster full: choose a player to release');
}

export function sign(r: RunState, o: Office, id: string, cutId?: string): Res {
  if (!o.freeAgents.includes(id) && !(o.pick?.includes(id))) return no('Not available');
  const room = rosterRoom(r, id, cutId); if (!room.ok) return room;
  const after = payroll(r) - (cutId ? salaryOf(r, cutId) : 0) + def(id).salary;
  if (after > r.cap) return no('Over the payroll cap');
  const res = addPlayer(r, id, cutId); if (!res.ok) return res;
  o.freeAgents = o.freeAgents.filter(x => x !== id);
  if (o.pick?.includes(id)) { o.pick = null; r.extraPicks--; }
  return OK;
}

export function cut(r: RunState, id: string): Res {
  if (!rosterIds(r).includes(id)) return no('Not on roster');
  const L = r.roster;
  if (L.lineup.includes(id) || L.bench.includes(id)) {
    const pos = L.lineup.includes(id) ? (r.players[id]?.pos ?? def(id).pos) : def(id).pos;
    const covered = L.lineup.includes(id) ? !!coverFor(r, id)
      : pos === 'DH' || [...L.lineup, ...L.bench].some(o => o !== id && (r.players[o]?.pos ?? def(o).pos) === pos);
    if (!covered) return no(`Nobody else on your team plays ${pos}. Sign another ${pos} before you cut him.`);
    releasePlayer(r, id, L.lineup.includes(id) ? coverFor(r, id)! : undefined);
    return OK;
  }
  if (L.rotation.includes(id)) return no('Your rotation needs two starters; sign a replacement instead');
  if (L.bullpen.includes(id) && L.bullpen.length <= 1) return no('Keep at least one reliever');
  releasePlayer(r, id);
  return OK;
}

export function buyPowerUp(r: RunState, o: Office, id: string): Res {
  const p = POWERUPS[id]; if (!p || !o.powerups.includes(id)) return no('Not available');
  if (r.cash < p.cost) return no('Not enough cash');
  r.cash -= p.cost; r.powerups.push(id); o.powerups = o.powerups.filter(x => x !== id); return OK;
}

export function buyCoaching(r: RunState, offer: CoachOffer, target?: string): Res {
  if (r.cash < offer.cost) return no('Not enough cash');
  if (offer.kind === 'remove-card') {
    if (!target || !CARDS[target] || CARDS[target].basic) return no('Pick a card from your deck to remove');
    if (!buildDeck(r).includes(target)) return no('That card is not in your deck');
    r.deckRemoved.push(target);
  } else if (offer.kind === 'teach-card') r.deckExtra.push(offer.cardId!);
  else r.readBonus = +(r.readBonus + .1).toFixed(2);
  r.cash -= offer.cost;
  if (r.office) r.office.coaching = r.office.coaching.filter((c: CoachOffer) => c !== offer);
  return OK;
}

export function acceptTrade(r: RunState, o: Office): Res {
  const t = o.trade; if (!t) return no('No trade on the table');
  if (!rosterIds(r).includes(t.give)) return no('That player is gone');
  if (t.cash < 0 && r.cash < -t.cash) return no('Not enough cash');
  if (payroll(r) - salaryOf(r, t.give) + def(t.get).salary > r.cap) return no('Over the payroll cap');
  const res = addPlayer(r, t.get, t.give); if (!res.ok) return res;
  r.cash += t.cash; o.trade = null; return OK;
}

export function rerollFreeAgents(r: RunState, o: Office): Res {
  const cost = 2 + o.rerolls; if (r.cash < cost) return no('Not enough cash');
  r.cash -= cost; o.rerolls++; o.freeAgents = offerFreeAgents(r, 3 + (teamMods(r).faSlots ?? 0)); return OK;
}

export type LevelChoice = { type: 'stat'; stat: keyof (HitterStats & PitcherStats) } | { type: 'card'; cardId: string };
export function resolveLevelUp(r: RunState, id: string, ch: LevelChoice): Res {
  const p = r.players[id]; if (!p || p.levelUps <= 0) return no('No level-up waiting');
  if (ch.type === 'stat') p.statBoost[ch.stat] = (p.statBoost[ch.stat] ?? 0) + 1;
  else {
    if (!def(id).cards.includes(ch.cardId) || p.cardUpgrades[ch.cardId]) return no('That card cannot be upgraded');
    const up = CARDS[ch.cardId].upgradeTo; if (!up) return no('That card cannot be upgraded');
    p.cardUpgrades[ch.cardId] = up;
  }
  p.levelUps--; return OK;
}

export function leaveOffice(r: RunState) { r.office = null; if (r.phase === 'office') r.phase = 'pregame'; }
