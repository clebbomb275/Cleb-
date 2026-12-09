import { Rng } from '../engine/rng';
import { newGame, type GameState } from '../engine/game';
import { mergeMods, type HitterStats, type Mods, type OpponentDef, type PitcherStats, type PlayerDef, type Pos, type TeamDef } from '../engine/types';
import { PLAYERS, FREE_AGENT_POOL, CALLUPS, callupFor } from '../content/players';
import { POWERUPS } from '../content/powerups';
import { CARDS } from '../content/cards';
import { START_TEAMS, OPPONENTS, ARCHETYPES, makeOpponent } from '../content/teams';
import { xpFrom, rollLuck, XP_PER_LEVEL, type LuckEvent } from './growth';

export interface PlayerInst { id: string; xp: number; level: number; hot: number; injured: number; levelUps: number; raise?: number; cardUpgrades: Record<string, string>; statBoost: Partial<HitterStats & PitcherStats>; pos?: Pos }
export interface DraftState { round: number; kinds: ('player' | 'powerup')[]; offers: string[][] }
export interface Roster { lineup: string[]; bench: string[]; rotation: string[]; bullpen: string[] }
export interface Opp { def: OpponentDef; team: TeamDef; players: Record<string, PlayerDef> }
export interface GameSummary { won: boolean; score: { us: number; them: number }; opponent: string; cash: number; xp: Record<string, number>; levelUps: string[]; luck: LuckEvent[]; series: string; phaseAfter: RunState['phase'] }
export interface RunState {
  version: 1; seed: number; rng: number; teamId: string; roster: Roster; players: Record<string, PlayerInst>;
  deckExtra: string[]; deckRemoved: string[]; powerups: string[]; cash: number; cap: number; readBonus: number; extraPicks: number;
  phase: 'draft' | 'pregame' | 'game' | 'office' | 'over' | 'champion';
  titleClaimed?: boolean;
  /** Set on runs that already have the v1.2 cap; older saves get +$30M once on load. */
  capV12?: boolean;
  season: { w: number; l: number; played: number }; playoffs: { round: 0 | 1 | 2 | 3; w: number; l: number };
  nextStarter: 0 | 1; draft: DraftState | null; game: GameState | null; opp: Opp | null; gameNo: number;
  lastSummary: GameSummary | null; office: any; unlockedNow?: string[];
}

/** Roster limits beyond the 9 starters and 2 rotation arms. Leaves room to add players during a run. */
export const BENCH_MAX = 4, PEN_MAX = 4, RAISE_PER_LEVEL = 1;
export const SERIES = [{ name: 'Regular Season', need: 0 }, { name: 'Division Series', need: 2 }, { name: 'League Championship Series', need: 2 }, { name: 'World Series', need: 3 }];
const R = (r: RunState) => Rng.from(r.rng);
const done = (r: RunState, g: Rng) => { r.rng = g.state(); };
const inst = (id: string): PlayerInst => ({ id, xp: 0, level: 1, hot: 0, injured: 0, levelUps: 0, cardUpgrades: {}, statBoost: {} });
export const rosterIds = (r: RunState) => [...r.roster.lineup, ...r.roster.bench, ...r.roster.rotation, ...r.roster.bullpen];
export const def = (id: string): PlayerDef => PLAYERS[id];

export function teamMods(r: RunState): Mods {
  return mergeMods([...r.powerups.map(p => POWERUPS[p].mods), START_TEAMS[r.teamId].mods ?? {}, { readBonus: r.readBonus }]);
}

function offerPlayers(g: Rng, exclude: string[]): string[] {
  const pool = FREE_AGENT_POOL.filter(id => !exclude.includes(id));
  const out: string[] = [];
  while (out.length < 3 && pool.length) {
    const roll = g.next(), rar = roll < .55 ? 0 : roll < .9 ? 1 : 2;
    const sub = pool.filter(id => PLAYERS[id].rarity === rar && !out.includes(id));
    const id = g.pick(sub.length ? sub : pool.filter(x => !out.includes(x)));
    out.push(id);
  }
  return out;
}
export function offerFreeAgents(r: RunState, n: number, exclude: string[] = []): string[] { const g = R(r); const o = offerPlayers(g, [...rosterIds(r), ...exclude]); while (o.length < n) { const more = offerPlayers(g, [...rosterIds(r), ...exclude, ...o]); o.push(...more.slice(0, n - o.length)); if (!more.length) break; } done(r, g); return o.slice(0, n); }

export function newRun(teamId: string, seed: number): RunState {
  const t = START_TEAMS[teamId], g = new Rng(seed);
  const roster: Roster = { lineup: [...t.lineup], bench: [...t.bench], rotation: [...t.rotation], bullpen: [...t.bullpen] };
  const r: RunState = {
    version: 1, seed, rng: 0, teamId, roster, players: {}, deckExtra: [], deckRemoved: [], powerups: [], cash: 5, cap: 130, capV12: true, readBonus: 0, extraPicks: 0,
    phase: 'draft', season: { w: 0, l: 0, played: 0 }, playoffs: { round: 0, w: 0, l: 0 }, nextStarter: 0, draft: null, game: null, opp: null, gameNo: 0, lastSummary: null, office: null,
  };
  for (const id of rosterIds(r)) r.players[id] = inst(id);
  const exclude = rosterIds(r);
  const p1 = offerPlayers(g, exclude), p2 = offerPlayers(g, [...exclude, ...p1]);
  const pu = g.shuffle(Object.keys(POWERUPS)).slice(0, 3);
  r.draft = { round: 0, kinds: ['player', 'player', 'powerup'], offers: [p1, p2, pu] };
  r.rng = g.state();
  return r;
}

/** Add a player. Hitters go to the bench if there is room, else replace `replaceId` (or the same-position starter). Pitchers replace a pitcher. The replaced player is released. */
export function addPlayer(r: RunState, id: string, replaceId?: string): { ok: boolean; reason?: string } {
  const d = def(id), R2 = r.roster;
  if (rosterIds(r).includes(id)) return { ok: false, reason: 'Already on the roster' };
  const pitcher = d.pos === 'SP' || d.pos === 'RP';
  if (!replaceId && !pitcher && R2.bench.length < BENCH_MAX) { R2.bench.push(id); r.players[id] = inst(id); return { ok: true }; }
  if (!replaceId && pitcher && R2.bullpen.length < PEN_MAX) { R2.bullpen.push(id); r.players[id] = inst(id); return { ok: true }; }
  let target = replaceId;
  if (!target) {
    if (pitcher) target = d.pos === 'SP' ? R2.rotation[1] : R2.bullpen.reduce((a, b) => (def(a).pitches!.stuff <= def(b).pitches!.stuff ? a : b));
    else target = R2.lineup.find(x => (r.players[x]?.pos ?? def(x).pos) === d.pos) ?? R2.bench[0];
  }
  const tDef = def(target!);
  const tPitch = tDef.pos === 'SP' || tDef.pos === 'RP';
  if (pitcher !== tPitch) return { ok: false, reason: pitcher ? 'Pitchers can only replace pitchers' : 'Hitters can only replace hitters' };
  for (const k of ['lineup', 'bench', 'rotation', 'bullpen'] as const) {
    const i = R2[k].indexOf(target!);
    if (i >= 0) { R2[k][i] = id; break; }
  }
  r.players[id] = inst(id);
  if (R2.lineup.includes(id)) r.players[id].pos = r.players[target!]?.pos ?? tDef.pos;
  delete r.players[target!];
  return { ok: true };
}
/** A bench hitter who can take over `id`'s lineup spot: same position (anyone can DH). */
export function coverFor(r: RunState, id: string): string | null {
  const pos = playPos(r, id);
  return r.roster.bench.find(b => b !== id && def(b).bats && (pos === 'DH' || def(b).pos === pos)) ?? null;
}
/** Release a player. A released starter's spot goes to `subId` (or the first bench hitter), who takes over his position. */
export function releasePlayer(r: RunState, id: string, subId?: string) {
  const L = r.roster, slot = L.lineup.indexOf(id), pos = slot >= 0 ? playPos(r, id) : undefined;
  for (const k of ['lineup', 'bench', 'rotation', 'bullpen'] as const) { const i = L[k].indexOf(id); if (i >= 0) L[k].splice(i, 1); }
  delete r.players[id];
  if (slot < 0) return;
  const sub = subId && L.bench.includes(subId) ? subId : L.bench.find(b => def(b).bats);
  if (!sub) return;
  L.bench.splice(L.bench.indexOf(sub), 1); L.lineup.splice(slot, 0, sub);
  if (r.players[sub]) r.players[sub].pos = pos;
}

export function draftPick(r: RunState, idx: number, replaceId?: string): { ok: boolean; reason?: string } {
  const d = r.draft!; const id = d.offers[d.round][idx];
  if (d.kinds[d.round] === 'player') { const res = addPlayer(r, id, replaceId); if (!res.ok) return res; }
  else r.powerups.push(id);
  d.round++;
  if (d.round >= d.kinds.length) { r.draft = null; r.phase = 'pregame'; }
  return { ok: true };
}

export function buildDeck(r: RunState): string[] {
  const out: string[] = [];
  for (const id of rosterIds(r)) for (const c of def(id).cards) out.push(r.players[id]?.cardUpgrades[c] ?? c);
  out.push(...r.deckExtra);
  for (const rm of r.deckRemoved) { const i = out.indexOf(rm); if (i >= 0) out.splice(i, 1); }
  return out.filter(c => CARDS[c]);
}

const playPos = (r: RunState, id: string): Pos => r.players[id]?.pos ?? def(id).pos;
/** The player as he plays today: boosts, streaks, injuries and out-of-position defense applied. */
export function effective(r: RunState, id: string, slotPos?: Pos): PlayerDef {
  const d = def(id), p = r.players[id];
  const adj = (v: number, k: string) => Math.max(1, Math.min(10, v + ((p?.statBoost as any)?.[k] ?? 0) + (p ? Math.sign(p.hot) : 0) - (p?.injured ? 2 : 0)));
  const out: PlayerDef = { ...d, cards: d.cards.map(c => p?.cardUpgrades[c] ?? c) };
  if (d.bats) {
    out.bats = Object.fromEntries(Object.entries(d.bats).map(([k, v]) => [k, adj(v, k)])) as any;
    const pos = slotPos ?? playPos(r, id);
    if (pos !== d.pos && pos !== 'DH') out.bats!.glove = Math.max(1, out.bats!.glove - (pos === 'C' ? 3 : 2));
  }
  if (d.pitches) out.pitches = Object.fromEntries(Object.entries(d.pitches).map(([k, v]) => [k, adj(v, k)])) as any;
  return out;
}

const hurt = (r: RunState, id: string) => !!r.players[id]?.injured;
/**
 * Lineup for today. An injured starter swaps with a healthy bench hitter (preferring one who plays his
 * position; the swap is kept). If nobody healthy is left, a minor-league call-up fills the spot for this
 * game only. Same for the mound: a healthy starter, else a call-up spot starter.
 */
export function gameLineup(r: RunState) {
  const L = r.roster;
  for (let i = 0; i < L.lineup.length; i++) {
    const id = L.lineup[i]; if (!hurt(r, id)) continue;
    const pos = playPos(r, id), ok = (b: string) => def(b).bats && !hurt(r, b);
    let j = L.bench.findIndex(b => ok(b) && (pos === 'DH' || def(b).pos === pos));
    if (j < 0) j = L.bench.findIndex(ok);
    if (j < 0) continue;
    const sub = L.bench[j];
    r.players[sub].pos = pos; L.lineup[i] = sub; L.bench[j] = id;
  }
  const players: Record<string, PlayerDef> = {};
  for (const id of rosterIds(r)) players[id] = effective(r, id);
  const lineup = L.lineup.map(id => {
    if (!hurt(r, id)) { players[id] = { ...players[id], pos: playPos(r, id) }; return id; }
    const pos = playPos(r, id), cu = callupFor(pos);
    players[cu] = { ...CALLUPS[cu], pos };
    return cu;
  });
  // two hurt players at the same position: give the second a different call-up, playing out of position
  const seen = new Set<string>();
  for (let i = 0; i < lineup.length; i++) {
    if (!seen.has(lineup[i])) { seen.add(lineup[i]); continue; }
    const pos = players[lineup[i]].pos, spare = Object.keys(CALLUPS).find(c => CALLUPS[c].bats && !seen.has(c) && !lineup.includes(c))!;
    const d = CALLUPS[spare]; players[spare] = { ...d, pos, bats: { ...d.bats!, glove: Math.max(1, d.bats!.glove - 2) } };
    lineup[i] = spare; seen.add(spare);
  }
  const healthy = (ids: string[]) => ids.filter(id => !hurt(r, id));
  let starter = L.rotation[r.nextStarter] ?? L.rotation[0];
  if (hurt(r, starter)) starter = L.rotation.find(s => !hurt(r, s)) ?? 'cu_sp';
  if (starter === 'cu_sp') players.cu_sp = CALLUPS.cu_sp;
  const bullpen = healthy(L.bullpen);
  const spare = L.rotation.filter(s => s !== starter && !hurt(r, s));
  return { lineup, bench: healthy(L.bench), pitcher: starter, bullpen: bullpen.length ? bullpen : spare, players };
}
/** Who fills in for each injured regular today (read-only preview for the pregame screen). */
export function callupsToday(r: RunState): Record<string, string> {
  const copy: RunState = JSON.parse(JSON.stringify(r)), L = gameLineup(copy), out: Record<string, string> = {};
  copy.roster.lineup.forEach((id, i) => { if (L.lineup[i] !== id) out[id] = L.lineup[i]; });
  const st = copy.roster.rotation[copy.nextStarter] ?? copy.roster.rotation[0];
  if (L.pitcher !== st) out[st] = L.pitcher;
  return out;
}

/** Which screen a saved run resumes on. Right after a game the office is not open yet: show the results again. */
export function resumeScreen(r: RunState): 'draft' | 'game' | 'results' | 'office' | 'pregame' | 'end' {
  if (r.phase === 'office') return !r.office && r.lastSummary ? 'results' : 'office';
  return r.phase === 'draft' ? 'draft' : r.phase === 'game' ? 'game' : r.phase === 'pregame' ? 'pregame' : 'end';
}
export function seriesName(r: RunState) { return SERIES[r.playoffs.round].name; }
export function opponentFor(r: RunState): Opp {
  if (r.opp) return r.opp;
  const g = R(r);
  const tiers = r.playoffs.round === 0 ? [1, 2] : r.playoffs.round === 1 ? [2, 3] : r.playoffs.round === 2 ? [3] : [4];
  const pool = OPPONENTS.filter(o => tiers.includes(o.tier));
  const d = g.pick(r.playoffs.round === 0 && r.season.played < 2 ? pool.filter(o => o.tier === 1) : pool);
  const { team, players } = makeOpponent(d, g, 'opp' + r.gameNo);
  done(r, g);
  return (r.opp = { def: d, team, players });
}

export function startGame(r: RunState) {
  const o = opponentFor(r), L = gameLineup(r), g = R(r);
  const userSide: 'home' | 'away' = r.gameNo % 2 === 0 ? 'home' : 'away';
  const t = START_TEAMS[r.teamId];
  const user = { teamId: 'user', name: t.name, lineup: L.lineup, bench: L.bench, pitcher: L.pitcher, bullpen: L.bullpen };
  const opp = { teamId: o.team.id, name: o.team.name, lineup: o.team.lineup, bench: o.team.bench, pitcher: g.pick(o.team.rotation), bullpen: o.team.bullpen };
  r.game = newGame({ away: userSide === 'away' ? user : opp, home: userSide === 'home' ? user : opp, userSide, deck: buildDeck(r), players: { ...L.players, ...o.players }, mods: { user: teamMods(r), opp: {} }, seed: g.next() * 2 ** 31 | 0, oppStyle: o.team.style });
  done(r, g); r.phase = 'game';
}

/** Update season/playoff standing for one result. Exposed for tests; finishGame calls it. */
export function recordResult(r: RunState, won: boolean) {
  if (r.playoffs.round === 0) {
    won ? r.season.w++ : r.season.l++; r.season.played++;
    if (r.season.played >= 5 || r.season.l >= 3) { if (r.season.w >= 3) toRound(r, 1); else r.phase = 'over'; }
  } else {
    won ? r.playoffs.w++ : r.playoffs.l++;
    const need = SERIES[r.playoffs.round].need;
    if (r.playoffs.w >= need) {
      if (r.playoffs.round === 3) { r.phase = 'champion'; r.unlockedNow = [...ARCHETYPES]; }
      else toRound(r, (r.playoffs.round + 1) as 2 | 3);
    } else if (r.playoffs.l >= need) r.phase = 'over';
  }
  if (r.phase !== 'over' && r.phase !== 'champion') r.phase = 'office';
}
function toRound(r: RunState, n: 1 | 2 | 3) { r.playoffs = { round: n, w: 0, l: 0 }; r.opp = null; }

export const canSkip = (r: RunState) => r.playoffs.round === 0 && r.season.w >= 3 && r.season.played < 5 && (r.phase === 'pregame' || r.phase === 'office');
export function skipGame(r: RunState, reward: 'pick' | 'cap' | 'cash') {
  if (!canSkip(r)) return false;
  r.season.played++; r.gameNo++; r.opp = null;
  if (reward === 'pick') r.extraPicks++; else if (reward === 'cap') r.cap += 10; else r.cash += 6;
  if (r.season.played >= 5) toRound(r, 1);
  r.phase = 'office';
  return true;
}

export function finishGame(r: RunState): GameSummary {
  const g = r.game!, us = g.score[g.userSide], them = g.score[g.userSide === 'home' ? 'away' : 'home'], won = g.winner === g.userSide;
  const mods = teamMods(r), rng = R(r), playoff = r.playoffs.round > 0;
  const series = seriesName(r), oppName = r.opp?.team.name ?? '';
  let homers = 0; const xp: Record<string, number> = {}, levelUps: string[] = [];
  for (const [id, line] of Object.entries(g.box)) {
    const p = r.players[id]; if (!p) continue;
    homers += line.hr;
    const gain = xpFrom(line, !!def(id).pitches, mods.xpMult ?? 1);
    if (!gain) continue;
    xp[id] = gain; p.xp += gain;
    while (p.xp >= XP_PER_LEVEL * p.level) { p.level++; p.levelUps++; p.raise = (p.raise ?? 0) + RAISE_PER_LEVEL; levelUps.push(id); }
  }
  const played = [...new Set(g.log.flatMap(e => [e.batter, e.pitcher]))].filter(id => r.players[id]);
  const luck = rollLuck(r.players, played, def, mods, rng);
  const cash = (won ? (playoff ? 6 : 4) + (mods.winCash ?? 0) : 2) + homers * (mods.homerCash ?? 0);
  r.cash += cash; r.nextStarter = (r.nextStarter ? 0 : 1); r.gameNo++;
  done(r, rng);
  const sameSeries = r.playoffs.round;
  recordResult(r, won);
  if (r.playoffs.round !== sameSeries || r.playoffs.round === 0) r.opp = null;
  r.game = null;
  return (r.lastSummary = { won, score: { us, them }, opponent: oppName, cash, xp, levelUps, luck, series, phaseAfter: r.phase });
}
