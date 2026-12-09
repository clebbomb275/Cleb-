import { INNINGS } from './types';
export { INNINGS };
import { Rng } from './rng';
import { HITS, OUTCOMES, type Mods, type Odds, type Outcome, type PlayerDef, type Pitch, type Style } from './types';
import { oddsFor, blend, normalize } from './odds';
import { applyOutcome, bunt, buntHitChance, BUNT_POP, steal, type Bases, type PlayResult } from './bases';
import { aiPitchDist, aiSwingDist, sample, makeRead, approachRead, pitchMatchesRead, swingMatchesRead, type Read, type Situation } from './ai';
import { card } from '../content/cards';

export interface SideInit { teamId: string; name: string; lineup: string[]; bench: string[]; pitcher: string; bullpen: string[] }
export interface Side extends SideInit { order: number; removed: string[]; fatigue: Record<string, number>; starter: string }
export interface PlayLog {
  inning: number; half: 'top' | 'bottom'; batter: string; pitcher: string; userBatting: boolean;
  cardId: string; aiCardId?: string; pitch?: Pitch; outcome?: Outcome; note?: string;
  runs: string[]; rbi: number; before: { home: number; away: number }; text: string; auto?: boolean; outsAfter: number; basesBefore: Bases; basesAfter: Bases;
}
export interface BoxLine { ab: number; h: number; hr: number; xbh: number; rbi: number; bb: number; k: number; outs: number; ra: number; sb: number }
export interface GameState {
  inning: number; half: 'top' | 'bottom'; outs: number; bases: Bases; score: { away: number; home: number };
  away: Side; home: Side; userSide: 'away' | 'home';
  deck: string[]; hand: string[]; discard: string[];
  log: PlayLog[]; over: boolean; winner?: 'away' | 'home';
  read: Read | null; ai: { pitch?: Pitch; cardId: string } | null;
  players: Record<string, PlayerDef>; mods: { user: Mods; opp: Mods }; oppStyle?: Style;
  rng: number; box: Record<string, BoxLine>; decisions: number;
}

const HAND = 4;
const R = (g: GameState) => Rng.from(g.rng);
const save = (g: GameState, r: Rng) => { g.rng = r.state(); };

export function newGame(a: { away: SideInit; home: SideInit; userSide: 'away' | 'home'; deck: string[]; players: Record<string, PlayerDef>; mods: { user: Mods; opp: Mods }; seed: number; oppStyle?: Style }): GameState {
  const mk = (s: SideInit): Side => ({ ...s, lineup: [...s.lineup], bench: [...s.bench], bullpen: [...s.bullpen], order: 0, removed: [], fatigue: { [s.pitcher]: 0 }, starter: s.pitcher });
  const r = new Rng(a.seed);
  const g: GameState = {
    inning: 1, half: 'top', outs: 0, bases: [null, null, null], score: { away: 0, home: 0 },
    away: mk(a.away), home: mk(a.home), userSide: a.userSide,
    deck: r.shuffle(a.deck), hand: [], discard: [], log: [], over: false, read: null, ai: null,
    players: a.players, mods: a.mods, oppStyle: a.oppStyle, rng: r.state(), box: {}, decisions: 0,
  };
  startHalf(g);
  return g;
}

export const battingKey = (g: GameState): 'away' | 'home' => (g.half === 'top' ? 'away' : 'home');
export const fieldingKey = (g: GameState): 'away' | 'home' => (g.half === 'top' ? 'home' : 'away');
export const userBatting = (g: GameState) => battingKey(g) === g.userSide;
export function side(g: GameState, who: 'user' | 'opp' | 'away' | 'home'): Side {
  const k = who === 'user' ? g.userSide : who === 'opp' ? (g.userSide === 'home' ? 'away' : 'home') : who;
  return g[k];
}
export function currentMatchup(g: GameState) {
  const bat = g[battingKey(g)], fld = g[fieldingKey(g)];
  return { batter: bat.lineup[bat.order % 9], pitcher: fld.pitcher, userBatting: userBatting(g) };
}
const P = (g: GameState, id: string) => g.players[id];
const baseId = (id: string) => id.replace(/_plus$/, '');
const owns = (p: PlayerDef, cardId: string) => p.cards.some(c => baseId(c) === baseId(cardId));
const box = (g: GameState, id: string) => (g.box[id] ??= { ab: 0, h: 0, hr: 0, xbh: 0, rbi: 0, bb: 0, k: 0, outs: 0, ra: 0, sb: 0 });

function situation(g: GameState): Situation {
  const fk = fieldingKey(g);
  return { outs: g.outs, risp: !!(g.bases[1] || g.bases[2]), runnerOn1: !!g.bases[0], basesEmpty: g.bases.every(b => !b), lead: g.score[fk] - g.score[battingKey(g)], inning: g.inning, style: g.oppStyle };
}
const teamGlove = (g: GameState, s: Side) => s.lineup.map(id => P(g, id)).filter(p => p.pos !== 'DH' && p.bats).reduce((a, p, _, arr) => a + p.bats!.glove / arr.length, 0);
const fatigueOf = (g: GameState, s: Side) => s.fatigue[s.pitcher] ?? 0;
const readSkill = (g: GameState, eye: number) => Math.min(.95, .18 + .05 * eye + (g.mods.user.readBonus ?? 0));

/** Draw the user's hand for this half (only cards for the side they're on), then set up the first at-bat. */
function startHalf(g: GameState) {
  g.discard.push(...g.hand); g.hand = [];
  const want = userBatting(g) ? 'off' : 'def';
  const r = R(g);
  for (let pass = 0; pass < 2 && g.hand.length < HAND; pass++) {
    const keep: string[] = [];
    while (g.deck.length && g.hand.length < HAND) { const c = g.deck.shift()!; (card(c).side === want ? g.hand : keep).push(c); }
    g.deck = [...keep, ...g.deck];
    if (g.hand.length < HAND && pass === 0) { g.deck.push(...r.shuffle(g.discard)); g.discard = []; }
  }
  save(g, r);
  prepareAtBat(g);
}

function aiPitcherChange(g: GameState) {
  const s = g[fieldingKey(g)];
  if (fieldingKey(g) === g.userSide) return;
  if (fatigueOf(g, s) >= .95 && s.bullpen.length) { const r = s.bullpen.shift()!; s.removed.push(s.pitcher); s.pitcher = r; s.fatigue[r] = 0; }
}

/** Decide the AI's hidden choice for this at-bat and produce the user's scouting read. */
function prepareAtBat(g: GameState) {
  if (g.over) return;
  aiPitcherChange(g);
  const r = R(g), sit = situation(g);
  const { batter, pitcher } = currentMatchup(g);
  const pd = P(g, pitcher), mix = pd.mix ?? { fastball: .6, breaking: .25, offspeed: .15 };
  if (userBatting(g)) {
    const ch = sample(aiPitchDist(pd, sit), r);
    g.ai = { pitch: ch.pitch, cardId: ch.cardId };
    g.read = makeRead(ch.pitch, mix, readSkill(g, P(g, batter).bats!.eye), r);
  } else {
    const ch = sample(aiSwingDist(P(g, batter), sit), r);
    g.ai = { cardId: ch.cardId };
    const catcher = g[fieldingKey(g)].lineup.map(id => P(g, id)).find(p => p.pos === 'C');
    g.read = approachRead(card(ch.cardId), mix, readSkill(g, catcher?.bats?.glove ?? 5), r);
  }
  save(g, r);
}

function matchupOdds(g: GameState, swingId: string, pitchId: string, pitch: Pitch): Odds {
  const { batter, pitcher } = currentMatchup(g);
  const b = P(g, batter), p = P(g, pitcher), fs = g[fieldingKey(g)];
  const ub = userBatting(g);
  const offOdds = { ...(ub ? g.mods.user.offOdds : g.mods.opp.offOdds) } as Partial<Odds>;
  if (ub && g.mods.user.rally && g.score[g.userSide] < g.score[g.userSide === 'home' ? 'away' : 'home']) for (const h of HITS) offOdds[h] = (offOdds[h] ?? 1) * 1.12;
  return oddsFor(b.bats!, p.pitches!, fatigueOf(g, fs), card(swingId), card(pitchId), pitch, {
    defGlove: teamGlove(g, fs), offOdds, defOdds: ub ? g.mods.opp.defOdds : g.mods.user.defOdds,
    ownerBonus: ub && owns(b, swingId), pitchOwnerBonus: !ub && owns(p, pitchId), risp: !!(g.bases[1] || g.bases[2]),
  });
}

function buntOdds(g: GameState, cardId: string): Odds {
  const { batter } = currentMatchup(g);
  const hit = buntHitChance(P(g, batter).bats!.speed, card(cardId).buntHit ?? 0);
  const o = Object.fromEntries(OUTCOMES.map(k => [k, 0])) as Odds;
  o['1B'] = hit; o.FB = (1 - hit) * BUNT_POP; o.GB = (1 - hit) * (1 - BUNT_POP);
  return o;
}

/** Honest odds for a user card, blended over whatever the scouting read leaves uncertain. */
export function previewOdds(g: GameState, cardId: string): Odds {
  const c = card(cardId);
  if (c.tactic === 'bunt') return buntOdds(g, cardId);
  if (c.tactic === 'ibb') { const o = Object.fromEntries(OUTCOMES.map(k => [k, 0])) as Odds; o.BB = 1; return o; }
  const sit = situation(g), { batter, pitcher } = currentMatchup(g), read = g.read!;
  if (userBatting(g)) {
    const opts = aiPitchDist(P(g, pitcher), sit).filter(o => pitchMatchesRead(read, o.pitch));
    return blend(opts.map(o => ({ w: o.w, odds: matchupOdds(g, cardId, o.cardId, o.pitch) })));
  }
  const opts = aiSwingDist(P(g, batter), sit).filter(o => swingMatchesRead(read, card(o.cardId)));
  return blend(opts.map(o => ({ w: o.w, odds: card(o.cardId).tactic === 'bunt' ? buntOdds(g, o.cardId) : matchupOdds(g, o.cardId, cardId, c.pitch ?? 'fastball') })));
}

export function canPlay(g: GameState, cardId: string): boolean {
  const c = card(cardId);
  if (g.over || c.side !== (userBatting(g) ? 'off' : 'def')) return false;
  if (!c.basic && !g.hand.includes(cardId)) return false;
  if (c.tactic === 'steal') return stealTarget(g) !== null;
  return true;
}
export function stealTarget(g: GameState): 1 | 2 | null {
  if (g.bases[1] && !g.bases[2]) return 2;
  if (g.bases[0] && !g.bases[1]) return 1;
  return null;
}
export function stealChance(g: GameState, cardId?: string): number {
  const t = stealTarget(g); if (!t) return 0;
  const runner = P(g, g.bases[t - 1]!), catcher = g[fieldingKey(g)].lineup.map(id => P(g, id)).find(p => p.pos === 'C');
  const bonus = (cardId ? card(cardId).stealBonus ?? 0 : 0) + (g.mods.user.stealBonus ?? 0);
  return Math.max(.02, Math.min(.98, .55 + .07 * (runner.bats!.speed - 5) - .04 * ((catcher?.bats?.glove ?? 5) - 5) - (t === 2 ? .1 : 0) + bonus));
}

const TEXT: Record<string, string> = { K: 'strikes out', GB: 'grounds out', FB: 'flies out', BB: 'walks', '1B': 'singles', '2B': 'doubles', '3B': 'triples', HR: 'homers', DP: 'grounds into a double play', SF: 'hits a sacrifice fly', FC: "reaches on a fielder's choice", SAC: 'lays down a sacrifice bunt', BUNT_HIT: 'bunts for a hit', POP: 'pops up the bunt' };
const lastName = (n: string) => n.split(' ').slice(-1)[0];

/** Play a card for the current at-bat (or a steal). Resolves the AI side, rolls, applies, advances the game. */
export function playCard(g: GameState, cardId: string, auto = false): PlayLog | null {
  if (!canPlay(g, cardId)) return null;
  const c = card(cardId);
  if (!c.basic) { g.hand.splice(g.hand.indexOf(cardId), 1); g.discard.push(cardId); }
  if (!auto) g.decisions++;
  const r = R(g), ub = userBatting(g), { batter, pitcher } = currentMatchup(g);
  const bs = g[battingKey(g)], fs = g[fieldingKey(g)];
  const before = { ...g.score };
  let res: PlayResult, outcome: Outcome | undefined, pitch: Pitch | undefined, aiCardId = g.ai?.cardId;

  if (c.tactic === 'steal') {
    const t = stealTarget(g)!, runner = g.bases[t - 1]!;
    const ok = r.chance(stealChance(g, cardId));
    const st = steal(g.bases, g.outs, t, 0, 5, -2, { chance: () => ok });
    if (ok) box(g, runner).sb++;
    const log: PlayLog = { inning: g.inning, half: g.half, batter: runner, pitcher, userBatting: ub, cardId, runs: [], rbi: 0, before, text: `${lastName(P(g, runner).name)} ${ok ? 'steals ' + (t === 1 ? 'second' : 'third') + '!' : 'is caught stealing'}`, note: ok ? 'SB' : 'CS', outsAfter: st.outs, basesBefore: [...g.bases] as Bases, basesAfter: st.bases };
    g.bases = st.bases; g.outs = st.outs; g.log.push(log); save(g, r);
    if (g.outs >= 3) endHalf(g);
    return log;
  }

  let swingId: string, pitchId: string;
  if (ub) { swingId = cardId; pitchId = g.ai!.cardId; pitch = g.ai!.pitch!; }
  else { swingId = g.ai!.cardId; pitchId = cardId; pitch = c.pitch ?? 'fastball'; }
  const sc = card(swingId), pc = card(pitchId);
  const speedOf = (id: string) => P(g, id).bats?.speed ?? 5;

  if (pc.tactic === 'ibb') res = applyOutcome(g.bases, g.outs, batter, (outcome = 'BB'), speedOf, r);
  else if (sc.tactic === 'bunt') res = bunt(g.bases, g.outs, batter, speedOf(batter), sc.buntHit ?? 0, r);
  else {
    outcome = r.weighted(matchupOdds(g, swingId, pitchId, pitch));
    res = applyOutcome(g.bases, g.outs, batter, outcome, speedOf, r);
  }
  // fatigue
  const pd = P(g, pitcher), isStarter = pitcher === fs.starter;
  const fm = ub ? 1 : isStarter ? g.mods.user.starterFatigue ?? 1 : g.mods.user.relieverFatigue ?? 1;
  fs.fatigue[pitcher] = Math.min(1.5, (fs.fatigue[pitcher] ?? 0) + Math.max(0, (1 + (pc.stamina ?? 0)) / (pd.pitches!.stamina * 3.2) * fm));
  // box score
  const bb = box(g, batter), pb = box(g, pitcher);
  const o = outcome ?? (res.note === 'BUNT_HIT' ? '1B' : 'GB');
  if (o !== 'BB' && res.note !== 'SAC') bb.ab++;
  if (HITS.includes(o)) { bb.h++; if (o === 'HR') bb.hr++; if (o !== '1B') bb.xbh++; }
  if (o === 'BB') bb.bb++;
  if (o === 'K') { bb.k++; pb.k++; }
  bb.rbi += res.rbi; pb.outs += res.outs - g.outs; pb.ra += res.runs.length;

  const basesBefore = [...g.bases] as Bases;
  g.bases = res.bases; g.outs = res.outs;
  g.score[battingKey(g)] += res.runs.length;
  bs.order = (bs.order + 1) % 9;
  const verb = TEXT[res.note && res.note !== 'SF' && res.note !== 'FC' ? res.note : o] ?? o;
  const runTxt = res.runs.length ? ` ${res.runs.length} run${res.runs.length > 1 ? 's' : ''} score${res.runs.length > 1 ? '' : 's'}.` : '';
  const log: PlayLog = { inning: g.inning, half: g.half, batter, pitcher, userBatting: ub, cardId, aiCardId, pitch, outcome, note: res.note, runs: res.runs, rbi: res.rbi, before, text: `${lastName(P(g, batter).name)} ${res.note === 'SF' ? TEXT.SF : res.note === 'FC' ? TEXT.FC : verb}.${runTxt}`, auto, outsAfter: g.outs, basesBefore, basesAfter: res.bases };
  g.log.push(log);
  save(g, r);

  if (g.half === 'bottom' && g.inning >= INNINGS && g.score.home > g.score.away) return finish(g, 'home'), log;
  if (g.outs >= 3) endHalf(g); else prepareAtBat(g);
  return log;
}

function finish(g: GameState, w: 'home' | 'away') { g.over = true; g.winner = w; g.read = null; g.ai = null; }

function endHalf(g: GameState) {
  if (g.half === 'top') {
    if (g.inning >= INNINGS && g.score.home > g.score.away) return finish(g, 'home');
    g.half = 'bottom';
  } else {
    if (g.inning >= INNINGS && g.score.home !== g.score.away) return finish(g, g.score.home > g.score.away ? 'home' : 'away');
    g.half = 'top'; g.inning++;
  }
  g.outs = 0; g.bases = [null, null, null];
  if (g.inning > INNINGS) { const bs = g[battingKey(g)]; g.bases[1] = bs.lineup[(bs.order + 8) % 9]; } // extra-innings runner on 2nd
  startHalf(g);
}

export function pitchingChange(g: GameState, relieverId: string): boolean {
  const s = side(g, 'user');
  if (g.over || !s.bullpen.includes(relieverId)) return false;
  s.bullpen.splice(s.bullpen.indexOf(relieverId), 1);
  s.removed.push(s.pitcher); s.pitcher = relieverId; s.fatigue[relieverId] = 0;
  return true;
}

export function pinchHit(g: GameState, benchId: string): boolean {
  const s = side(g, 'user');
  if (g.over || !userBatting(g) || !s.bench.includes(benchId)) return false;
  const i = s.order % 9, old = s.lineup[i];
  s.bench.splice(s.bench.indexOf(benchId), 1); s.removed.push(old); s.lineup[i] = benchId;
  const r = R(g); g.read = makeRead(g.ai!.pitch!, P(g, currentMatchup(g).pitcher).mix ?? { fastball: .6, breaking: .25, offspeed: .15 }, readSkill(g, P(g, benchId).bats!.eye), r); save(g, r);
  return true;
}

const quality = (g: GameState, id: string) => { const b = P(g, id).bats; return b ? b.contact + b.power + b.eye : 0; };
/**
 * Why this at-bat is worth managing, or null for a routine one that plays itself:
 * the final inning (and extras), a runner on 2nd or 3rd, or the batting team's best hitter at the plate.
 */
export function keyMoment(g: GameState): string | null {
  if (g.over) return null;
  if (g.inning > INNINGS) return 'Extra innings';
  if (g.inning === INNINGS) return 'Final inning';
  if (g.bases[1] || g.bases[2]) return g.bases[1] && g.bases[2] ? 'Runners in scoring position' : 'Runner in scoring position';
  const bs = g[battingKey(g)], batter = currentMatchup(g).batter;
  if (bs.lineup.every(id => quality(g, id) <= quality(g, batter))) return userBatting(g) ? 'Your best hitter is up' : 'Their best hitter is up';
  return null;
}
/** A routine at-bat: auto-played with the basic card. */
export function isLowStakes(g: GameState): boolean { return !keyMoment(g); }
export function autoPlay(g: GameState): PlayLog | null { return playCard(g, userBatting(g) ? 'swing' : 'fastball', true); }

export interface AutoCtx { auto: boolean; busy: boolean; sheetOpen: boolean; sel: string }
/** Auto-resolve only routine at-bats the user is not actively deciding. */
export function autoPlayAllowed(g: GameState, c: AutoCtx): boolean {
  if (g.over || !c.auto || c.busy || c.sheetOpen) return false;
  if (c.sel && !card(c.sel).basic) return false;
  return isLowStakes(g);
}
